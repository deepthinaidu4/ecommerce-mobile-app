import React, { useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { RootStackParamList } from "../../navigation/types";
import { useTheme } from "../../theme/useTheme";
import { api } from "../../services/api";

type AddEditAddressRouteProp = RouteProp<RootStackParamList, "AddEditAddress">;

const addressSchema = z.object({
  fullName: z.string().min(1, "Full name is required").max(60, "Name too long"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").max(15, "Phone too long"),
  street: z.string().min(1, "Street address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().min(6, "Pincode must be at least 6 digits").max(8, "Invalid pincode"),
  country: z.string().optional(),
  label: z.enum(["Home", "Office", "Other"]).optional(),
  isDefault: z.boolean().optional(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

export default function AddEditAddressScreen() {
  const { colors, typography } = useTheme();
  const route = useRoute<AddEditAddressRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const { addressId } = route.params || {};
  const isEditMode = !!addressId;

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      street: "",
      city: "",
      state: "",
      pincode: "",
      country: "India",
      label: "Home",
      isDefault: false,
    },
  });

  const { isLoading: loadingAddress } = useQuery({
    queryKey: ["address", addressId],
    queryFn: async () => {
      const res = await api.get(`/addresses/${addressId}`);
      const addr = res.data.data;
      if (addr) {
        reset({
          fullName: addr.fullName,
          phone: addr.phone,
          street: addr.street,
          city: addr.city,
          state: addr.state,
          pincode: addr.pincode,
          country: addr.country || "India",
          label: addr.label || "Home",
          isDefault: addr.isDefault || false,
        });
      }
      return addr;
    },
    enabled: isEditMode,
  });

  const createAddressMutation = useMutation({
    mutationFn: async (data: AddressFormValues) => {
      const res = await api.post("/addresses", {
        ...data,
        country: data.country || "India",
        label: data.label || "Home",
        isDefault: data.isDefault || false,
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      Alert.alert("Success", "Address created successfully!");
      navigation.goBack();
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to create address");
    },
  });

  const updateAddressMutation = useMutation({
    mutationFn: async (data: AddressFormValues) => {
      const res = await api.put(`/addresses/${addressId}`, {
        ...data,
        country: data.country || "India",
        label: data.label || "Home",
        isDefault: data.isDefault || false,
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      queryClient.invalidateQueries({ queryKey: ["address", addressId] });
      Alert.alert("Success", "Address updated successfully!");
      navigation.goBack();
    },
    onError: (err: any) => {
      Alert.alert("Error", err.response?.data?.message || "Failed to update address");
    },
  });

  const onSubmit: SubmitHandler<AddressFormValues> = (data) => {
    if (isEditMode) {
      updateAddressMutation.mutate(data);
    } else {
      createAddressMutation.mutate(data);
    }
  };

  const isSaving = createAddressMutation.isPending || updateAddressMutation.isPending;

  if (isEditMode && loadingAddress) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      <Text style={[styles.title, { color: colors.text, fontFamily: typography.fontFamily.bold }]}>
        {isEditMode ? "Update Delivery Address" : "Add New Delivery Address"}
      </Text>

      <View style={styles.formContainer}>
        <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
          Contact Person Name
        </Text>
        <Controller
          control={control}
          name="fullName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
              placeholder="e.g. John Doe"
              placeholderTextColor={colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.fullName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.fullName.message}</Text>}

        <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
          Phone Number
        </Text>
        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
              placeholder="e.g. 9876543210"
              placeholderTextColor={colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              keyboardType="phone-pad"
            />
          )}
        />
        {errors.phone && <Text style={[styles.errorText, { color: colors.error }]}>{errors.phone.message}</Text>}

        <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
          Street Address / House No.
        </Text>
        <Controller
          control={control}
          name="street"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, height: 80, textAlignVertical: "top", fontFamily: typography.fontFamily.regular }]}
              placeholder="Flat No, Wing, Building Name, Street Name"
              placeholderTextColor={colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              multiline
              numberOfLines={3}
            />
          )}
        />
        {errors.street && <Text style={[styles.errorText, { color: colors.error }]}>{errors.street.message}</Text>}

        <View style={styles.sideBySide}>
          <View style={styles.flexItem}>
            <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              Pincode
            </Text>
            <Controller
              control={control}
              name="pincode"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
                  placeholder="600001"
                  placeholderTextColor={colors.textMuted}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  keyboardType="numeric"
                />
              )}
            />
            {errors.pincode && <Text style={[styles.errorText, { color: colors.error }]}>{errors.pincode.message}</Text>}
          </View>

          <View style={[styles.flexItem, { marginLeft: 16 }]}>
            <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              City
            </Text>
            <Controller
              control={control}
              name="city"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
                  placeholder="e.g. Chennai"
                  placeholderTextColor={colors.textMuted}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.city && <Text style={[styles.errorText, { color: colors.error }]}>{errors.city.message}</Text>}
          </View>
        </View>

        <View style={styles.sideBySide}>
          <View style={styles.flexItem}>
            <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              State
            </Text>
            <Controller
              control={control}
              name="state"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
                  placeholder="e.g. Tamil Nadu"
                  placeholderTextColor={colors.textMuted}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.state && <Text style={[styles.errorText, { color: colors.error }]}>{errors.state.message}</Text>}
          </View>

          <View style={[styles.flexItem, { marginLeft: 16 }]}>
            <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              Country
            </Text>
            <Controller
              control={control}
              name="country"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, { borderColor: colors.border, color: colors.text, fontFamily: typography.fontFamily.regular }]}
                  placeholder="e.g. India"
                  placeholderTextColor={colors.textMuted}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.country && <Text style={[styles.errorText, { color: colors.error }]}>{errors.country.message}</Text>}
          </View>
        </View>

        <Text style={[styles.inputLabel, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
          Address Label
        </Text>
        <Controller
          control={control}
          name="label"
          render={({ field: { onChange, value } }) => (
            <View style={styles.segmentRow}>
              {(["Home", "Office", "Other"] as const).map((lbl) => (
                <TouchableOpacity
                  key={lbl}
                  style={[
                    styles.segmentBtn,
                    value === lbl ? { backgroundColor: colors.primary } : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
                  ]}
                  onPress={() => onChange(lbl)}
                >
                  <Text style={[styles.segmentText, value === lbl ? { color: "#fff", fontFamily: typography.fontFamily.bold } : { color: colors.text, fontFamily: typography.fontFamily.medium }]}>
                    {lbl}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        />

        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchLeft}>
            <Text style={[styles.switchTitle, { color: colors.text, fontFamily: typography.fontFamily.semibold }]}>
              Set as Default Address
            </Text>
            <Text style={[styles.switchDesc, { color: colors.textMuted, fontFamily: typography.fontFamily.regular }]}>
              Make this address the primary option on checkout.
            </Text>
          </View>
          <Controller
            control={control}
            name="isDefault"
            render={({ field: { onChange, value } }) => (
              <Switch
                trackColor={{ false: colors.border, true: colors.primary + "60" }}
                thumbColor={value ? colors.primary : "#f4f3f4"}
                onValueChange={onChange}
                value={value}
              />
            )}
          />
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={handleSubmit(onSubmit)}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={[styles.saveBtnText, { fontFamily: typography.fontFamily.bold }]}>
              {isEditMode ? "Save Changes" : "Create Address"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  title: {
    fontSize: 20,
    marginBottom: 20,
  },
  formContainer: {
    width: "100%",
  },
  inputLabel: {
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 11,
    marginTop: -8,
    marginBottom: 10,
    marginLeft: 4,
  },
  sideBySide: {
    flexDirection: "row",
  },
  flexItem: {
    flex: 1,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
    marginTop: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentText: {
    fontSize: 13,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    marginBottom: 32,
  },
  switchLeft: {
    flex: 1,
    marginRight: 16,
  },
  switchTitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  switchDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  saveBtn: {
    width: "100%",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
  },
});